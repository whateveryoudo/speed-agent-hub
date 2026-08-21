import { getHealth } from "@/features/system/api/health";
import { isHttpError } from "@/lib/http";
export default async function Home() {
  let health = null;
  let errorMessage: string | null = null;
  try {
    health = await getHealth();
  } catch (error) {
    console.error(error);
    errorMessage = isHttpError(error) ? error.message : "未知错误";
  }
  return (
    <main>
      <h1>验证health接口</h1>
      {errorMessage ? (
        <pre className="rounted bg-red-500 text-white p-4 text-sm">
          {errorMessage}
        </pre>
      ) : (
        <pre className="rounted bg-green-500 text-white p-4 text-sm">
          {JSON.stringify(health, null, 2)}
        </pre>
      )}
    </main>
  );
}
