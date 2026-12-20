import { AnalyzeMessage } from "@/components/AnalyzeMessage";

export const metadata = {
  title: "Analisis SMS",
  description: "Tempel isi SMS untuk melihat hasil analisis SpamGuard.",
};

export default function AnalysisPage() {
  return <AnalyzeMessage />;
}
