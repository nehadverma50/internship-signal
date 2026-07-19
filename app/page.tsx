import { requireChatGPTUser } from "./chatgpt-auth";
import { InternshipDesk } from "./components/internship-desk";

export const dynamic = "force-dynamic";

export default async function Home() {
  await requireChatGPTUser("/");
  return <InternshipDesk />;
}
