import { useWorkspaceMembers } from "../../../hooks/useWorkspaceMembers";

import "./MemberAvatar.css";

interface MemberFaceProps {
  name: string;
  avatarUrl?: string | null;
  className?: string;
  initials?: "one" | "two";
}

function memberInitials(name: string, mode: "one" | "two" = "one"): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (mode === "one" || parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

function avatarTone(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i)) % 5;
  }
  return hash;
}

export function MemberFace({ name, avatarUrl, className = "", initials = "one" }: MemberFaceProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        title={name}
        className={`member-face ${className}`.trim()}
      />
    );
  }

  return (
    <div
      className={`member-face member-face-fallback member-face--tone-${avatarTone(name)} ${className}`.trim()}
      title={name}
      aria-label={name}
    >
      {memberInitials(name, initials)}
    </div>
  );
}

interface MemberAvatarProps {
  memberId?: number | null;
}

function MemberAvatar({ memberId }: MemberAvatarProps) {
  const members = useWorkspaceMembers();
  if (memberId == null) return null;

  const member = members.find((item) => item.id === memberId);
  if (!member) return null;

  return (
    <MemberFace
      name={member.name}
      avatarUrl={member.avatarUrl}
      className={member.avatarUrl ? "user-avatar" : "user-avatar-fallback"}
    />
  );
}

export default MemberAvatar;
