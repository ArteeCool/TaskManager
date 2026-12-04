import type { Tag } from "@/features/boards/model/types";
import { X } from "lucide-react";

// Pick black or white text so the label stays readable on any tag color.
const readableTextColor = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255,
        g = (n >> 8) & 255,
        b = n & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#111827" : "#ffffff";
};

const TagBadge = ({
    tag,
    size = "md",
    onRemove,
}: {
    tag: Pick<Tag, "name" | "color">;
    size?: "sm" | "md";
    onRemove?: (e: React.MouseEvent) => void;
}) => (
    <span
        className={`inline-flex items-center gap-1 rounded-full font-medium max-w-full ${
            size === "sm" ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-1"
        }`}
        style={{ backgroundColor: tag.color, color: readableTextColor(tag.color) }}
        title={tag.name}
    >
        <span className="truncate">{tag.name}</span>
        {onRemove && (
            <button
                type="button"
                onClick={onRemove}
                className="rounded-full opacity-70 hover:opacity-100"
                aria-label={`Remove tag ${tag.name}`}
            >
                <X size={12} />
            </button>
        )}
    </span>
);

export default TagBadge;
