import Link from "next/link";
export default async function Home() {
  return (
    <main>
      <Link href="/chat">打开聊天页面</Link>
    </main>
  );
}
