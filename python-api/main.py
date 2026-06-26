import os
import uuid
import tempfile
import subprocess
import json
import threading
from typing import Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import yt_dlp
import openai
import boto3
from botocore.config import Config
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Cliponax Python API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Clients ───────────────────────────────────────────
openai_client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

r2 = boto3.client(
    "s3",
    endpoint_url=f"https://{os.getenv('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com",
    aws_access_key_id=os.getenv("R2_ACCESS_KEY_ID"),
    aws_secret_access_key=os.getenv("R2_SECRET_ACCESS_KEY"),
    config=Config(signature_version="s3v4"),
    region_name="auto"
)

BUCKET = os.getenv("R2_BUCKET_NAME", "cliponax-videos")

# ─── Job store (mémoire) ───────────────────────────────
jobs: dict = {}

# ─── Modèles ───────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    url: str
    user_id: str
    video_id: str
    minutes_to_analyze: int
    source_type: str = "youtube"

class JobStatus(BaseModel):
    job_id: str
    status: str
    progress: int
    message: str
    shorts: list = []
    error: Optional[str] = None

# ─── Routes ────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0"}

@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        "status": "queued",
        "progress": 0,
        "message": "En attente...",
        "shorts": [],
        "error": None
    }
    thread = threading.Thread(
        target=process_video_sync,
        args=(job_id, req),
        daemon=True
    )
    thread.start()
    return {"job_id": job_id}

@app.get("/status/{job_id}")
def get_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job introuvable")
    return jobs[job_id]

@app.get("/video-info")
async def video_info(url: str):
    try:
        ydl_opts = {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            return {
                "title": info.get("title", "Vidéo sans titre"),
                "duration_seconds": info.get("duration", 0),
                "thumbnail": info.get("thumbnail", ""),
                "uploader": info.get("uploader", "")
            }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

def process_video_sync(job_id: str, req: AnalyzeRequest):
    tmp_dir = tempfile.mkdtemp()
    
    try:
        update_job(job_id, "downloading", 5, "Téléchargement de la vidéo...")
        video_path = download_video(req.url, tmp_dir, req.minutes_to_analyze)
        
        update_job(job_id, "transcribing", 25, "Transcription audio en cours...")
        transcript = transcribe_audio(video_path)
        
        update_job(job_id, "analyzing", 45, "Analyse IA des moments forts...")
        segments = detect_best_segments(transcript, req.minutes_to_analyze)
        
        update_job(job_id, "generating", 60, "Génération des shorts...")
        shorts = []
        
        for i, segment in enumerate(segments):
            progress = 60 + int((i / len(segments)) * 30)
            update_job(job_id, "generating", progress, f"Génération short {i+1}/{len(segments)}...")
            
            short_path = generate_short(video_path, segment, tmp_dir, i)
            
            if short_path and os.path.exists(short_path):
                r2_key = f"shorts/{req.user_id}/{req.video_id}/short_{i+1}.mp4"
                upload_to_r2(short_path, r2_key)
                
                shorts.append({
                    "title": f"Short {i+1} — {segment.get('title', '')}",
                    "r2_key": r2_key,
                    "duration": segment.get("duration", 30),
                    "start": segment.get("start", 0),
                    "end": segment.get("end", 30)
                })
        
        update_job(job_id, "done", 100, "Shorts générés avec succès !", shorts)
        
    except Exception as e:
        print(f"❌ Error in process_video: {e}")
        update_job(job_id, "error", 0, "Erreur lors du traitement", error=str(e))
    
    finally:
        cleanup(tmp_dir)

# ─── Fonctions utilitaires ─────────────────────────────

def update_job(job_id, status, progress, message, shorts=None, error=None):
    jobs[job_id].update({
        "status": status,
        "progress": progress,
        "message": message,
        "shorts": shorts or jobs[job_id].get("shorts", []),
        "error": error
    })


def download_video(url: str, tmp_dir: str, max_minutes: int) -> str:
    output_path = os.path.join(tmp_dir, "source.mp4")
    max_seconds = max_minutes * 60
    
    ydl_opts = {
        "format": "bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "outtmpl": output_path,
        "quiet": True,
        "no_warnings": True,
    }
    
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([url])
    
    if max_seconds:
        trimmed_path = os.path.join(tmp_dir, "trimmed.mp4")
        subprocess.run([
            "ffmpeg", "-i", output_path,
            "-t", str(max_seconds),
            "-c", "copy",
            "-y", trimmed_path
        ], capture_output=True)
        
        if os.path.exists(trimmed_path):
            return trimmed_path
    
    return output_path


def transcribe_audio(video_path: str) -> dict:
    audio_path = video_path.replace(".mp4", ".mp3")
    
    subprocess.run([
        "ffmpeg", "-i", video_path,
        "-vn", "-ar", "16000",
        "-ac", "1", "-b:a", "64k",
        "-y", audio_path
    ], capture_output=True)
    
    if not os.path.exists(audio_path):
        return {"segments": [], "text": ""}
    
    with open(audio_path, "rb") as f:
        response = openai_client.audio.transcriptions.create(
            model="whisper-1",
            file=f,
            response_format="verbose_json",
            timestamp_granularities=["segment"]
        )
    
    return {
        "text": response.text,
        "segments": [
            {
                "start": s.start,
                "end": s.end,
                "text": s.text
            }
            for s in (response.segments or [])
        ]
    }


def detect_best_segments(transcript: dict, minutes_analyzed: int) -> list:
    if minutes_analyzed <= 20:
        num_shorts = 8
    elif minutes_analyzed <= 60:
        num_shorts = 14
    else:
        num_shorts = 25
    
    text = transcript.get("text", "")
    segments = transcript.get("segments", [])
    
    if not text or not segments:
        return create_uniform_segments(minutes_analyzed, num_shorts)
    
    prompt = f"""Analyse cette transcription vidéo et identifie les {num_shorts} meilleurs moments pour créer des shorts viraux de 15 à 60 secondes.

Transcription :
{text[:4000]}

Segments disponibles (avec timestamps) :
{json.dumps(segments[:50], ensure_ascii=False)}

Retourne UNIQUEMENT un JSON valide avec ce format exact :
{{
  "segments": [
    {{
      "start": 10.5,
      "end": 45.2,
      "title": "Titre accrocheur du short",
      "reason": "Pourquoi ce moment est viral"
    }}
  ]
}}

Règles :
- Chaque segment dure entre 15 et 60 secondes
- Commence sur un moment fort (émotion, info clé, humour)
- Pas de chevauchement entre segments
- Titres courts et accrocheurs
"""
    
    try:
        response = openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            max_tokens=2000
        )
        
        result = json.loads(response.choices[0].message.content)
        return result.get("segments", [])
        
    except Exception as e:
        print(f"GPT error: {e}")
        return create_uniform_segments(minutes_analyzed, num_shorts)


def create_uniform_segments(minutes: int, num_shorts: int) -> list:
    total_seconds = minutes * 60
    segment_duration = 30
    step = total_seconds / num_shorts
    
    segments = []
    for i in range(num_shorts):
        start = i * step
        end = min(start + segment_duration, total_seconds)
        segments.append({
            "start": start,
            "end": end,
            "title": f"Moment {i+1}",
            "reason": "Segment automatique"
        })
    
    return segments


def generate_short(
    video_path: str,
    segment: dict,
    tmp_dir: str,
    index: int
) -> Optional[str]:
    start = segment.get("start", 0)
    end = segment.get("end", 30)
    duration = end - start
    
    if duration < 3:
        return None
    
    output_path = os.path.join(tmp_dir, f"short_{index}.mp4")
    
    cmd = [
        "ffmpeg",
        "-ss", str(start),
        "-i", video_path,
        "-t", str(duration),
        "-vf", (
            "crop=ih*9/16:ih:iw/2-ih*9/32:0,"
            "scale=1080:1920:force_original_aspect_ratio=decrease,"
            "pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black"
        ),
        "-c:v", "libx264",
        "-crf", "23",
        "-preset", "fast",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        "-y",
        output_path
    ]
    
    result = subprocess.run(cmd, capture_output=True, text=True)
    
    if result.returncode != 0:
        print(f"FFmpeg error: {result.stderr}")
        return None
    
    return output_path


def upload_to_r2(file_path: str, r2_key: str):
    with open(file_path, "rb") as f:
        r2.put_object(
            Bucket=BUCKET,
            Key=r2_key,
            Body=f,
            ContentType="video/mp4"
        )
    print(f"✅ Uploaded: {r2_key}")


def cleanup(tmp_dir: str):
    import shutil
    try:
        shutil.rmtree(tmp_dir)
        print(f"✅ Cleaned: {tmp_dir}")
    except Exception as e:
        print(f"Cleanup error: {e}")
