"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Check, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface DocumentSelectorProps {
  selectedSources: string[];
  onSelectionChange: (sources: string[]) => void;
  /** Bump this counter to trigger a re-fetch (e.g. after upload). */
  refreshKey?: number;
}

export function DocumentSelector({
  selectedSources,
  onSelectionChange,
  refreshKey = 0,
}: DocumentSelectorProps) {
  const [documents, setDocuments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/documents`);
      if (res.ok) {
        const data: { documents: string[] } = await res.json();
        setDocuments(data.documents);
      }
    } catch {
      /* backend may be offline */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments, refreshKey]);

  const toggleSource = useCallback(
    (source: string) => {
      onSelectionChange(
        selectedSources.includes(source)
          ? selectedSources.filter((s) => s !== source)
          : [...selectedSources, source],
      );
    },
    [selectedSources, onSelectionChange],
  );

  const allSelected =
    documents.length > 0 && selectedSources.length === documents.length;

  const toggleAll = useCallback(() => {
    onSelectionChange(allSelected ? [] : [...documents]);
  }, [allSelected, documents, onSelectionChange]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground py-1">
        <RefreshCw className="size-3 animate-spin" />
        Loading documents…
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-1">
        No documents indexed yet. Upload a PDF above.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Documents ({selectedSources.length}/{documents.length})
        </span>
        <Button
          id="toggle-all-documents"
          variant="ghost"
          size="sm"
          className="h-6 text-xs px-2"
          onClick={toggleAll}
        >
          {allSelected ? "Deselect all" : "Select all"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {documents.map((doc) => {
          const isSelected = selectedSources.includes(doc);
          return (
            <Badge
              key={doc}
              id={`doc-badge-${doc}`}
              variant={isSelected ? "default" : "outline"}
              className={`
                cursor-pointer text-xs px-2.5 py-1 transition-all duration-200
                ${isSelected
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
                }
              `}
              onClick={() => toggleSource(doc)}
            >
              {isSelected ? (
                <Check className="size-3 mr-1" />
              ) : (
                <FileText className="size-3 mr-1" />
              )}
              {doc}
            </Badge>
          );
        })}
      </div>
    </div>
  );
}
