"use client";
import { Copy as Button } from "./copy";

export const Copy = ({ text, label, className }: { text: string; label: string; className?: string }) => <Button get={() => text} label={label} className={className} />;
