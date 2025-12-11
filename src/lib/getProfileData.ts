import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "./database.types";

export const getProfileData = async (supabase: SupabaseClient<Database>) => {
  const { data: profile, error } = await supabase
    .from("profile")
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("Error fetching profile:", error);
    return null;
  }

  return profile;
};
