import { createClient } from "./supabase-server";

export const getPremiumContent = async (id: number) => {
  const supabase = await createClient();
  
  const { data: video } = await supabase
    .from("premium_content")
    .select("*")
    .eq("id", id)
    .single();
  
  console.log(video);
  return video;
};
