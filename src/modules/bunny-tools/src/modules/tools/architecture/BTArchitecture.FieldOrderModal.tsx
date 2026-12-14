"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { BTModal } from "../../shared/BTModal";
import { BTButton, BTTextInput } from "../../shared/BTForm";

export interface BTArchitectureFieldOrderItem {
  originalIndex: number;
  label: string;
}

export interface BTArchitectureFieldOrderModalProps {
  open: boolean;
  fields: Array<{ label: string }>;
  onApply: (items: BTArchitectureFieldOrderItem[]) => void;
  onClose: () => void;
}

export function BTArchitectureFieldOrderModal({
  open,
  fields,
  onApply,
  onClose,
}: BTArchitectureFieldOrderModalProps) {
  const [items, setItems] = useState<BTArchitectureFieldOrderItem[]>(() =>
    fields.map((field, index) => ({ originalIndex: index, label: field.label })),
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    setItems((previous) => {
      const next = [...previous];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  return (
    <BTModal
      open={open}
      title="Adjust fields"
      onClose={onClose}
      className="max-w-md"
      footer={
        <>
          <BTButton variant="secondary" onClick={onClose}>
            Cancel
          </BTButton>
          <BTButton onClick={() => onApply(items)}>Apply</BTButton>
        </>
      }
    >
      <p className="mb-3 text-xs text-[#8a7960]">
        Drag titles to reorder the output sections. You can also rename a title.
      </p>
      <ul className="flex flex-col gap-2">
        {items.map((item, index) => (
          <li
            key={item.originalIndex}
            draggable
            onDragStart={() => setDragIndex(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null) move(dragIndex, index);
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={`flex items-center gap-1.5 rounded-lg border bg-white p-1.5 ${
              dragIndex === index ? "border-amber-400 opacity-60" : "border-[#ece2d0]"
            }`}
          >
            <GripVertical className="h-4 w-4 flex-shrink-0 cursor-grab text-[#b9a88c]" />
            <BTTextInput
              value={item.label}
              onChange={(event) =>
                setItems((previous) =>
                  previous.map((entry, entryIndex) =>
                    entryIndex === index
                      ? { ...entry, label: event.target.value }
                      : entry,
                  ),
                )
              }
              className="flex-1 py-1.5 text-xs font-semibold"
              aria-label="Field title"
            />
            <button
              type="button"
              onClick={() => move(index, index - 1)}
              disabled={index === 0}
              className="rounded p-1 text-[#8a7960] hover:bg-amber-50 disabled:opacity-30"
              title="Move up"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => move(index, index + 1)}
              disabled={index === items.length - 1}
              className="rounded p-1 text-[#8a7960] hover:bg-amber-50 disabled:opacity-30"
              title="Move down"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </BTModal>
  );
}

export default BTArchitectureFieldOrderModal;
