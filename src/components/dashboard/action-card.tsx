import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface ActionCardProps {
  href: string;
  label: string;
  icon: LucideIcon;
}

export function ActionCard({ href, label, icon: Icon }: ActionCardProps) {
  return (
    <Link href={href} className="flex">
      <Card className="w-full hover:bg-primary/5 hover:shadow-lg transition-all duration-300 ease-in-out border-primary/10">
        <CardContent className="flex flex-col items-center justify-center p-4 space-y-2">
          <div className="p-3 bg-primary/10 rounded-full">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          <span className="text-xs font-semibold text-center text-primary/90">{label}</span>
        </CardContent>
      </Card>
    </Link>
  );
}
