import { Layout } from "@/components/layout/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useGetStats } from "@workspace/api-client-react";
import { ArrowRight, Brain, Database, ShieldAlert, Activity, CheckCircle2, ChevronRight, Microscope } from "lucide-react";

export default function Home() {
  const { data: stats } = useGetStats();

  return (
    <Layout>
      {/* Hero Section */}
      <section id="home" className="relative min-h-[90vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="/images/hero-bg.png"
            alt="AI CT Scan Interface"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/40"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>
          {/* Animated Orbs */}
          <motion.div
            animate={{
              x: [0, 30, 0],
              y: [0, -30, 0],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-20 right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              x: [0, -20, 0],
              y: [0, 20, 0],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute bottom-20 left-20 w-80 h-80 bg-accent/20 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              x: [0, 15, 0],
              y: [0, 15, 0],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/2 left-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl"
          />

        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-5xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Activity className="w-4 h-4" />
              <span>Trained on Pakistani Demographics</span>
            </div>
            <h3 className="text-5xl md:text-6xl font-bold font-heading leading-tight mb-6 tracking-tight">
              Lung Cancer Detection Trained On <span className="text-gradient">Local Data.</span>
            </h3>
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-7xl leading-relaxed">
              AI models trained on Western populations drop in accuracy when applied to Pakistani patients due to demographic and clinical variance.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/upload">
                <Button size="lg" className="text-base px-8 h-14 bg-primary text-primary-foreground hover:bg-primary/90">
                  Try Demo <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="text-base px-8 h-14 border-border hover:bg-secondary">
                  Researcher Login
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Stats Bar */}
      <section className="border-y border-border bg-secondary/30 backdrop-blur-sm py-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-2 gap-8">
            
            <div className="flex flex-col items-center justify-center text-center">
              <div className="text-4xl font-heading font-bold text-primary mb-2">94%</div>
              <div className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">Model Accuracy</div>
            </div>
            <div className="flex flex-col items-center justify-center text-center">
              <div className="text-4xl font-heading font-bold text-foreground mb-2">0.989</div>
              <div className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">AUC Score</div>
            </div>
          </div>
        </div>
      </section>

      {/* The Problem */}


      {/* Benchmark Table */}
      <section id="benchmark" className="py-15 bg-secondary/30 border-y border-border">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-4">
            <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6">Performance Benchmark</h2>
            <p className="text-lg text-muted-foreground">
              Evaluated strictly on the local test set. Our localized architecture significantly outperforms generic models applied out-of-the-box.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border">
                  <th className="p-4 font-heading font-semibold text-muted-foreground">Model Architecture</th>
                  <th className="p-4 font-heading font-semibold text-muted-foreground">Accuracy</th>
                  <th className="p-4 font-heading font-semibold text-muted-foreground">AUC Score</th>
                  <th className="p-4 font-heading font-semibold text-muted-foreground">F1 Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="bg-primary/5 hover:bg-primary/10 transition-colors">
                  <td className="p-4 font-medium text-primary flex items-center gap-2">
                    <Microscope className="w-4 h-4" />
                    ViT-Small/16 (Ours) 
                  </td>
                  <td className="p-4 font-bold text-foreground">94%</td>
                  <td className="p-4 font-bold text-foreground">0.99</td>
                  <td className="p-4 font-bold text-foreground">0.94</td>
                </tr>
                <tr className="hover:bg-muted/20 transition-colors">
                  <td className="p-4 text-muted-foreground">EfficientNetB3</td>
                  <td className="p-4">95%</td>
                  <td className="p-4">0.76</td>
                  <td className="p-4">0.512</td>
                </tr>
                <tr className="hover:bg-muted/20 transition-colors">
                  <td className="p-4 text-muted-foreground">ResNet50</td>
                  <td className="p-4">99%</td>
                  <td className="p-4">0.72</td>
                  <td className="p-4">0.91</td>
                </tr>
                <tr className="hover:bg-muted/20 transition-colors">
                  <td className="p-4 text-muted-foreground">DenseNet169</td>
                  <td className="p-4">97%</td>
                  <td className="p-4">0.78</td>
                  <td className="p-4">0.67</td>
                </tr>
                <tr className="hover:bg-muted/20 transition-colors">
                  <td className="p-4 text-muted-foreground">DenseNet201</td>
                  <td className="p-4">93%</td>
                  <td className="p-4">0.81</td>
                  <td className="p-4">0.94</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="try" className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="/images/model-arch.png"
            alt="Architecture"
            className="w-full h-full object-cover opacity-10"
          />
          <div className="absolute inset-0 bg-background/80"></div>
        </div>
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <h2 className="text-4xl md:text-5xl font-heading font-bold mb-6">Ready to test the model?</h2>
          <p className="text-xl text-muted-foreground mb-10">
            Upload a CT scan and see the analysis in real-time. Fast, secure, and precise.
          </p>
          <Link href="/upload">
            <Button size="lg" className="text-lg px-10 h-16 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_30px_rgba(var(--primary),0.3)] hover:shadow-[0_0_40px_rgba(var(--primary),0.5)] transition-all">
              Launch Research Portal <ChevronRight className="ml-2 w-6 h-6" />
            </Button>
          </Link>
        </div>
      </section>
    </Layout>
  );
}