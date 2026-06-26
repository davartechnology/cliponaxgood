 "use client";
 import { useState } from "react";
 import { useRouter } from "next/navigation";
 import { createSupabaseBrowserClient } from "../../../lib/supabase-client";

 export default function LoginPage() {
   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [showPassword, setShowPassword] = useState(false);
   const [error, setError] = useState("");
   const [loading, setLoading] = useState(false);
   const router = useRouter();

   const handleLogin = async () => {
     setLoading(true);
     setError("");
     const supabase = createSupabaseBrowserClient();
     const { error } = await supabase.auth.signInWithPassword({
       email,
       password,
     });
     setLoading(false);
     if (error) {
       setError(error.message);
     } else {
       router.push("/dashboard");
     }
   };

   return (
     <div className="min-h-screen flex items-center justify-center bg-gray-100">
       <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md flex flex-col items-center">
         <div className="text-3xl font-bold text-purple-600 mb-4">CLIPONAX</div>
         <div className="text-xl font-semibold mb-6">Connexion</div>
         <div className="w-full flex flex-col gap-4">
           <div>
             <input
               type="email"
               placeholder="Email"
               value={email}
               onChange={e => setEmail(e.target.value)}
               className="w-full px-4 py-2 rounded border border-gray-300 focus:outline-none focus:border-purple-600"
               disabled={loading}
             />
           </div>
           <div className="relative">
             <input
               type={showPassword ? "text" : "password"}
               placeholder="Mot de passe"
               value={password}
               onChange={e => setPassword(e.target.value)}
               className="w-full px-4 py-2 rounded border border-gray-300 focus:outline-none focus:border-purple-600"
               disabled={loading}
             />
             <button
               type="button"
               className="absolute right-2 top-2 text-sm text-gray-500"
               onClick={() => setShowPassword(!showPassword)}
               tabIndex={-1}
             >
               {showPassword ? "Masquer" : "Afficher"}
             </button>
           </div>
           {error && <div className="text-red-600 text-sm mt-2">{error}</div>}
           <div>
             <button
               className="w-full bg-purple-600 text-white font-semibold py-2 rounded hover:bg-purple-700 transition disabled:opacity-50"
               onClick={handleLogin}
               disabled={loading}
             >
               {loading ? "Connexion..." : "Se connecter"}
             </button>
           </div>
         </div>
         <div className="mt-4 text-sm">
           Pas de compte ?
           <span
             className="text-purple-600 font-semibold cursor-pointer ml-1 hover:underline"
             onClick={() => router.push("/register")}
           >
             S'inscrire
           </span>
         </div>
       </div>
     </div>
   );
 }
