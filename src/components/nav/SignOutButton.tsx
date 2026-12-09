import { signOutAction } from "@/app/actions/auth";
import Icon from "@/components/Icon";

export default function SignOutButton({ className = "btn btn-ghost" }: { className?: string }) {
  return (
    <form action={signOutAction}>
      <button type="submit" className={className}>
        <Icon name="logout" size={18} />
        Sign out
      </button>
    </form>
  );
}
