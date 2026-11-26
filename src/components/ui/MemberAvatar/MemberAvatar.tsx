import { useWorkspaceMembers } from "../../../hooks/useWorkspaceMembers";

import "./MemberAvatar.css";

interface MemberAvatarProps {
  memberId?: number | null;
}

function MemberAvatar({ memberId }: MemberAvatarProps) {
  const members = useWorkspaceMembers();
  if (memberId == null) return null;

  const member = members.find((item) => item.id === memberId);
  if (!member) return null;

  const initial = member.name.charAt(0).toUpperCase();

  if (member.avatarUrl) {
    return (
      <img
        src={member.avatarUrl}
        alt={member.name}
        title={member.name}
        className="user-avatar"
      />
    );
  }

  return (
    <div className="user-avatar-fallback" title={member.name} aria-label={member.name}>
      {initial}
    </div>
  );
}

export default MemberAvatar;
