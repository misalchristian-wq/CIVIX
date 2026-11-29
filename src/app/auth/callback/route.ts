import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Clear temporary session so the user can cleanly proceed to /login from /verified
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/verified`);
    }
    return NextResponse.redirect(
      `${origin}/verified?status=error&message=${encodeURIComponent(error.message)}`
    );
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/verified`);
    }
    return NextResponse.redirect(
      `${origin}/verified?status=error&message=${encodeURIComponent(error.message)}`
    );
  }

  return NextResponse.redirect(`${origin}/verified`);
}
