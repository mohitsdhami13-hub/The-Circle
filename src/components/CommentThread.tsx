"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { Id } from "../../convex/_generated/dataModel";
import { formatRelativeTime } from "@/lib/utils";


export function CommentThread({ loopId }: { loopId: Id<"tradeLoops"> }) {
  const comments = useQuery(api.comments.listByLoop, { loopId });
  const createComment = useMutation(api.comments.create);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setIsSending(true);
    try {
      await createComment({ loopId, text });
      setText("");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to post message");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Discussion</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-80 overflow-y-auto mb-4">
          {comments === undefined ? (
            <div className="flex justify-center py-4">
              <Spinner size="sm" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-sm text-stone-400 dark:text-stone-500 text-center py-4">
              No messages yet. Start the conversation!
            </p>
          ) : (
            comments.map((comment) => (
              <div
                key={comment._id}
                className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50"
              >
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100">
                    {comment.userName}
                  </span>
                  <span className="text-xs text-stone-400 dark:text-stone-500">
                    {formatRelativeTime(comment.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  {comment.text}
                </p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            id="comment-input"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" isLoading={isSending} size="md">
            Send
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default CommentThread;
