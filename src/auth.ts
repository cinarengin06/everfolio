import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

export const config = z.object({
  url: z.string().regex(/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/),
  key: z.string().regex(/^sb_publishable_[a-zA-Z0-9_-]{12,}$/),
});
type Row = {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
};
export type Student = {
  id: string;
  family_id: string;
  display_name: string;
  school: string | null;
  grade: string | null;
  archived_at: string | null;
  photo_jpeg?: string | null;
};
export type PortfolioSettings = {
  ids: string[];
  theme: number;
  music?: string;
  layout: import("./exportHtml").PdfLayout;
  photos: boolean;
  edits: Record<string, Partial<Pick<Moment, "title" | "description">>>;
};
export type SavedPortfolio = {
  id: string;
  student_id: string;
  title: string;
  settings: PortfolioSettings;
  created_at: string;
};
export type PublishedPortfolio = {
  gallery?: string[];
  thumbnail?: string | null;
  theme?: number;
  theme_music?: boolean;
  id: string;
  title: string;
  description: string;
  published_at: string;
};
export type Invite = {
  id: string;
  family_id: string;
  role: string;
  label: string;
  used_at: string | null;
  expires_at: string;
  revoked_at: string | null;
};
type Table<T, I = never, U = never> = {
  Row: T;
  Insert: I;
  Update: U;
  Relationships: [];
};
export type Moment = {
  intelligence?: import("./intelligence").Details;
  id: string;
  student_id: string;
  title: string;
  description: string;
  category: string;
  event_date: string | null;
  grade: string;
  school_year: string;
  tags: string[];
  link: string | null;
  status: string;
};
export type Database = {
  public: {
    Tables: {
      portfolio_links: Table<
        {
          id: string;
          portfolio_id: string;
          expires_at: string;
          snapshot: object;
        },
        { portfolio_id: string; expires_at: string; snapshot: object }
      >;
      portfolio_reports: Table<
        {
          portfolio_id: string;
          reason: string;
          reporter: string;
          created_at: string;
        },
        { portfolio_id: string; reason: string }
      >;
      activity_inbox: Table<
        {
          id: string;
          recipient: string;
          kind: string;
          actor_relationship?: string | null;
          category?: string | null;
          moment_id: string | null;
          portfolio_id: string | null;
          created_at: string;
          seen: boolean;
        },
        never,
        { seen: boolean }
      >;
      push_devices: Table<
        {
          id: string;
          user_id: string;
          expo_push_token: string;
          platform: string;
          created_at: string;
          updated_at: string;
        },
        {
          user_id: string;
          expo_push_token: string;
          platform: string;
          updated_at?: string;
        },
        Partial<{
          user_id: string;
          expo_push_token: string;
          platform: string;
          updated_at: string;
        }>
      >;
      portfolios: Table<
        SavedPortfolio,
        Pick<SavedPortfolio, "student_id" | "title" | "settings">,
        Partial<Pick<SavedPortfolio, "title" | "settings">>
      >;
      published_portfolios: Table<
        PublishedPortfolio,
        Omit<PublishedPortfolio, "published_at">,
        Partial<
          Pick<
            PublishedPortfolio,
            | "title"
            | "description"
            | "gallery"
            | "thumbnail"
            | "theme"
            | "theme_music"
          >
        >
      >;
      portfolio_votes: Table<
        { portfolio_id: string; voter_id: string; value: number },
        { portfolio_id: string; voter_id?: string; value: number },
        { value: number }
      >;
      moments: Table<
        Moment & { created_by: string; created_at: string },
        Moment,
        Partial<Omit<Moment, "student_id" | "id">>
      >;
      assets: Table<{
        id: string;
        moment_id: string;
        storage_key: string;
        status: string;
        mime: string;
        bytes: number;
      }>;
      asset_previews: Table<
        { asset_id: string; jpeg: string },
        { asset_id: string; jpeg: string }
      >;
      students: Table<
        Student,
        Omit<Student, "id" | "archived_at">,
        Partial<Omit<Student, "id" | "family_id">>
      >;
      family_members: Table<{
        family_id: string;
        role: string;
        user_id: string;
        status: string;
      }>;
      invitations: Table<Invite>;
      families: { Row: Row; Insert: never; Update: never; Relationships: [] };
    };
    Views: Record<never, never>;
    Functions: {
      create_share_link: {
        Args: { target: string };
        Returns: string;
      };
      delete_student: { Args: { target_student: string }; Returns: undefined };
      replace_memory_photo: {
        Args: { mid: string; original: string; replacement: string };
        Returns: undefined;
      };
      request_account_deletion: {
        Args: { confirmation: string };
        Returns: boolean;
      };
      review_publications: {
        Args: { target?: string; decision?: string };
        Returns: { id: string; title: string; reason: string }[] | null;
      };
      portfolio_score: {
        Args: { pid: string };
        Returns: { likes: number; dislikes: number }[];
      };
      remove_entry: { Args: { mid: string }; Returns: undefined };
      remove_memory_asset: { Args: { mid: string; aid: string }; Returns: undefined };
      reserve_asset: {
        Args: { mid: string; aid: string; kind: string; nbytes: number };
        Returns: string;
      };
      finish_asset: {
        Args: { aid: string; object_key: string };
        Returns: string;
      };
      issue_family_code: { Args: { fid: string; access_role?: string }; Returns: string };
      invite_adult: {
        Args: {
          fid: string;
          address: string;
          nickname: string;
          access_role: string;
        };
        Returns: string;
      };
      join_family: { Args: { code: string }; Returns: string };
      cancel_access: { Args: { invite_id: string }; Returns: undefined };
      create_family: { Args: { family_name: string }; Returns: string };
    };
  };
};
export async function authenticate(
  auth: SupabaseClient["auth"],
  address: string,
  code?: string,
  emailRedirectTo?: string,
) {
  const email = z.email().parse(address.trim());
  const result =
    code === undefined
      ? await auth.signInWithOtp({ email, options: { emailRedirectTo } })
      : await auth.verifyOtp({
          email,
          token: z
            .string()
            .regex(/^\d{6,10}$/)
            .parse(code.trim()),
          type: "email",
        });
  if (result.error) throw result.error;
}
export async function logout(auth: SupabaseClient["auth"]) {
  const { error } = await auth.signOut({ scope: "local" });
  if (error) throw error;
}
export function signInError(e: unknown) {
  if (e instanceof z.ZodError) return "invalidInput";
  const err = e as { status?: number; code?: string };
  if (err?.code === "over_email_send_rate_limit") return "mailLimit";
  if (err?.code === "otp_expired") return "invalidInput";
  if (err?.status === 429) return "slowDown";
  return "error";
}

