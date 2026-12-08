import { signOut } from "@/lib/auth";
import Icon from "@/components/Icon";

export default function SignOutButton({ className = "" }: { className?: string }) {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      <button type="submit" className={`btn btn-ghost ${className}`}>
        <Icon name="logout" size={18} />
        Sign out
      </button>
    </form>
  );
}
