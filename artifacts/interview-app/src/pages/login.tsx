import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useLoginCandidate } from "@workspace/api-client-react";
import { useAuth } from "@/context/auth";
import { Link } from "wouter";
import { Video, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

const schema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { setCandidate } = useAuth();
  const { toast } = useToast();
  const login = useLoginCandidate();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: FormValues) => {
    login.mutate(
      { data: values },
      {
        onSuccess: (resp) => {
          setCandidate({
            id: resp.candidate.id,
            name: resp.candidate.name,
            email: resp.candidate.email,
            token: resp.token,
          });
          setLocation("/hardware-check");
        },
        onError: () => {
          toast({ title: "Login failed", description: "Invalid email or password.", variant: "destructive" });
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Link href="/">
          <button className="flex items-center gap-1.5 text-sidebar-foreground/60 hover:text-sidebar-foreground text-sm mb-8 transition-colors" data-testid="link-back-home">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </Link>
        <div className="bg-card border border-card-border rounded-2xl p-8 shadow-lg">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
              <Video className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-foreground tracking-tight">InterviewAI</span>
          </div>
          <h1 className="text-xl font-bold text-foreground mb-1">Sign in</h1>
          <p className="text-sm text-muted-foreground mb-6">Continue your interview process.</p>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="jane@example.com" data-testid="input-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input {...field} type="password" placeholder="••••••••" data-testid="input-password" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-white"
                disabled={login.isPending}
                data-testid="button-login"
              >
                {login.isPending ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </Form>

          <p className="text-sm text-muted-foreground text-center mt-4">
            New candidate?{" "}
            <Link href="/register">
              <span className="text-primary hover:underline cursor-pointer" data-testid="link-register">Create account</span>
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
