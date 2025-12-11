import { createClient } from "./supabase-server";

export const getDetailLessons = async (id: number) => {
  const supabase = await createClient();
  
  const { data: lessons } = await supabase
    .from("lesson")
    .select("*")
    .eq("id", id)
    .single();

  return lessons;
};
