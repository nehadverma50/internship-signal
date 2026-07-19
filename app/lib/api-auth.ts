import { getChatGPTUser } from "@/app/chatgpt-auth";

export async function requireApiUser() {
  const user = await getChatGPTUser();
  if (user) return { user, response: null };

  return {
    user: null,
    response: Response.json(
      { error: "Sign in with ChatGPT to use this private workspace." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    ),
  };
}
