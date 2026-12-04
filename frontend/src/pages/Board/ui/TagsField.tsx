import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type {
    Tag,
    Task,
    TaskRequest,
} from "@/features/boards/model/types";
import { useCreateTag, useDeleteTag } from "@/features/boards/lib/hooks";
import TagBadge from "./TagBadge";

const PRESET_COLORS = [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22c55e",
    "#14b8a6",
    "#3b82f6",
    "#6366f1",
    "#a855f7",
    "#ec4899",
    "#64748b",
];

interface TagsFieldProps {
    targetTask: Task;
    boardId: number;
    boardTags: Tag[];
    handleUpdateTask: (taskId: number, payload: Partial<TaskRequest>) => void;
}

const TagsField = ({
    targetTask,
    boardId,
    boardTags,
    handleUpdateTask,
}: TagsFieldProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [newColor, setNewColor] = useState(PRESET_COLORS[6]);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const createTag = useCreateTag();
    const deleteTag = useDeleteTag();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
                setSearch("");
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (isOpen) inputRef.current?.focus();
    }, [isOpen]);

    const currentTags = targetTask.tags ?? [];
    const currentIds = new Set(currentTags.map((t) => t.id));

    const setTaskTags = (ids: number[]) =>
        handleUpdateTask(targetTask.id, {
            tags: ids,
            position: targetTask.position,
        });

    const toggleTag = (tag: Tag) =>
        setTaskTags(
            currentIds.has(tag.id)
                ? [...currentIds].filter((id) => id !== tag.id)
                : [...currentIds, tag.id]
        );

    const query = search.trim();
    const filtered = boardTags.filter((t) =>
        t.name.toLowerCase().includes(query.toLowerCase())
    );
    const exactMatch = boardTags.some(
        (t) => t.name.toLowerCase() === query.toLowerCase()
    );

    const handleCreate = () => {
        if (!query || exactMatch) return;
        createTag.mutate(
            { boardId, name: query, color: newColor },
            {
                onSuccess: (tag) => {
                    setSearch("");
                    setTaskTags([...currentIds, tag.id]);
                },
                onError: (e) => toast.error(e.message),
            }
        );
    };

    const handleDelete = (tag: Tag, e: React.MouseEvent) => {
        e.stopPropagation();
        if (
            !window.confirm(
                `Delete tag "${tag.name}"? It will be removed from every task on this board.`
            )
        )
            return;
        deleteTag.mutate(tag.id, {
            onError: (err) => toast.error(err.message),
        });
    };

    return (
        <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Tags</label>

            {currentTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {currentTags.map((tag) => (
                        <TagBadge
                            key={tag.id}
                            tag={tag}
                            onRemove={(e) => {
                                e.stopPropagation();
                                toggleTag(tag);
                            }}
                        />
                    ))}
                </div>
            )}

            <div className="relative" ref={dropdownRef}>
                <button
                    type="button"
                    onClick={() => setIsOpen((o) => !o)}
                    className="w-full flex items-center justify-between px-3 py-2 text-sm border border-input rounded-lg bg-background hover:bg-muted transition-colors"
                >
                    <span className="text-muted-foreground">
                        {currentTags.length ? "Edit tags" : "Add tags"}
                    </span>
                    <ChevronDown
                        size={16}
                        className={`transition-transform ${
                            isOpen ? "rotate-180" : ""
                        }`}
                    />
                </button>

                {isOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-background border border-border rounded-lg shadow-lg">
                        <div className="p-2 border-b border-border">
                            <input
                                ref={inputRef}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        if (!exactMatch) handleCreate();
                                        else {
                                            const match = boardTags.find(
                                                (t) =>
                                                    t.name.toLowerCase() ===
                                                    query.toLowerCase()
                                            );
                                            if (match) toggleTag(match);
                                        }
                                    }
                                }}
                                maxLength={50}
                                placeholder="Search or create a tag…"
                                className="w-full px-2 py-1.5 text-sm bg-muted rounded-md outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>

                        <div className="max-h-56 overflow-y-auto py-1">
                            {filtered.map((tag) => (
                                <div
                                    key={tag.id}
                                    onClick={() => toggleTag(tag)}
                                    className="group flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-muted"
                                >
                                    <span className="w-4 flex justify-center">
                                        {currentIds.has(tag.id) && (
                                            <Check size={14} />
                                        )}
                                    </span>
                                    <TagBadge tag={tag} size="sm" />
                                    <button
                                        type="button"
                                        onClick={(e) => handleDelete(tag, e)}
                                        className="ml-auto p-1 rounded text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100"
                                        aria-label={`Delete tag ${tag.name}`}
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}

                            {filtered.length === 0 && !query && (
                                <p className="px-3 py-2 text-sm text-muted-foreground">
                                    No tags on this board yet. Type a name to
                                    create one.
                                </p>
                            )}
                        </div>

                        {query && !exactMatch && (
                            <div className="border-t border-border p-2 space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                    {PRESET_COLORS.map((c) => (
                                        <button
                                            key={c}
                                            type="button"
                                            onClick={() => setNewColor(c)}
                                            className={`w-5 h-5 rounded-full border-2 ${
                                                newColor === c
                                                    ? "border-foreground"
                                                    : "border-transparent"
                                            }`}
                                            style={{ backgroundColor: c }}
                                            aria-label={`Color ${c}`}
                                        />
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCreate}
                                    disabled={createTag.isPending}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted disabled:opacity-50"
                                >
                                    <Plus size={14} />
                                    Create
                                    <TagBadge
                                        tag={{ name: query, color: newColor }}
                                        size="sm"
                                    />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TagsField;
