"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
function authEmail(id:string){const normalized=id.trim().toLowerCase();if(!/^[a-z0-9_-]{3,32}$/.test(normalized))throw new Error("invalid_id");return normalized+"@route-feedback.invalid";}
export async function loginAction(data:FormData){
  const id=String(data.get("adminId")??"");const password=String(data.get("password")??"");
  if(!password||password.length>128)redirect("/login?error=invalid");
  const supabase=await createClient();const {error}=await supabase.auth.signInWithPassword({email:authEmail(id),password});
  if(error)redirect("/login?error=invalid");redirect("/dashboard");
}
export async function logoutAction(){const supabase=await createClient();await supabase.auth.signOut();redirect("/login");}