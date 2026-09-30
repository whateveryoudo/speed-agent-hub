"use client";
import { Textarea, Button } from "@/components/ui";
export function ChatComposer({
  value,
  onChange,
  onSend,
  busy,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  busy?: boolean;
}) {
  return (
    <div className="flex gap-2 border-t border-border p-3">
      <Textarea
        disabled={busy}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="输入消息，Enter 发送，Shift+Enter 换行"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void onSend();
          }
        }}
      />
      <Button className="shrink-0 self-end" onClick={onSend} loading={busy} disabled={busy}>
        发送
      </Button>
    </div>
  );
}
