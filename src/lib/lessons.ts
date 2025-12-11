import { createClient } from "./supabase-server";

export const getAllLessons = async () => {
  const supabase = await createClient();
  
  const { data: lessons, error } = await supabase.from("lesson").select("*");
  if (error) {
    console.error("Supabase error:", error);
    return [];
  }
  return lessons || [];
};

export const getAllPremiumContent = async () => {
  const supabase = await createClient();
  
  const { data: premium_content, error } = await supabase.from("premium_content").select("*");
  if (error) {
    console.error("Supabase error:", error);
    return [];
  }
  return premium_content || [];
};


