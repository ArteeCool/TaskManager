import type { Comment } from "@/features/boards/model/types";
import { Button } from "@/shared/ui";
import { Trash2 } from "lucide-react";
import { Fragment } from "react";

const URL_RE = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
const TRAILING_PUNCT_RE = /[.,!?;:)\]}'"]+$/;

// Turn plain-text URLs into links. React escapes everything else, so this is XSS-safe.
const Linkified = ({ text }: { text: string }) => {
    const parts = text.split(URL_RE);
    return (
        <>
            {parts.map((part, i) => {
                if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
                const trailing = part.match(TRAILING_PUNCT_RE)?.[0] ?? "";
                const url = trailing ? part.slice(0, -trailing.length) : part;
                const href = url.startsWith("www.") ? `https://${url}` : url;
                return (
                    <Fragment key={i}>
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary-600 dark:text-primary-400 underline underline-offset-2 break-all hover:opacity-80"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {url}
                        </a>
                        {trailing}
                    </Fragment>
                );
            })}
        </>
    );
};

const CommentCard = ({
    comment,
    onDelete,
    canDelete,
}: {
    comment: Comment;
    onDelete?: () => void;
    canDelete?: boolean;
}) => {
    const images = comment.images ?? [];

    return (
        <>
            {comment && comment.author && (
                <div className="group bg-card border border-border rounded-xl p-4">
                    <div className="flex items-start space-x-3">
                        <img
                            className="w-8 h-8 rounded-full border border-border/50"
                            src={comment.author.avatarurl}
                            alt={comment.author.fullname}
                        />

                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                                <div className="flex flex-col">
                                    <h3 className="text-sm font-semibold text-foreground truncate">
                                        {comment.author.fullname}
                                    </h3>
                                    <p className="text-xs text-foreground/70 truncate">
                                        {comment.author.email}
                                    </p>
                                </div>

                                {canDelete && (
                                    <Button
                                        variant="ghost"
                                        className="opacity-0 group-hover:opacity-100 h-8 w-8 p-0 transition-all duration-200 text-gray-400 hover:text-red-500 rounded-full"
                                        onClick={onDelete}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>

                            <div className="text-xs text-gray-400 mb-2">
                                {new Date(comment.created_at).toLocaleString()}
                            </div>
                            {(comment.content || images.length > 0) && (
                                <div className="bg-background/50 rounded-lg p-3 border border-border space-y-3">
                                    {comment.content && (
                                        <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap wrap-anywhere">
                                            <Linkified text={comment.content} />
                                        </p>
                                    )}
                                    {images.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {images.map((src) => (
                                                <a
                                                    key={src}
                                                    href={src}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block"
                                                >
                                                    <img
                                                        src={src}
                                                        alt="Comment attachment"
                                                        loading="lazy"
                                                        className="h-28 max-w-[14rem] object-cover rounded-md border border-border hover:opacity-90 transition-opacity"
                                                    />
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default CommentCard;
