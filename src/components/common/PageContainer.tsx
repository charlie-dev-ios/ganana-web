import type { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
}

export function PageContainer({ children }: PageContainerProps) {
  return (
    <div className="container mx-auto flex flex-col gap-6 px-4 py-6 sm:py-8">
      {children}
    </div>
  );
}
