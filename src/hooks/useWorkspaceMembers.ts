import { useEffect, useState } from "react";

import type { WorkspaceMember } from "../types/Auth";

import { authApi } from "../api/auth";
import { useAuthStore } from "../stores/authStore";

const cache = new Map<number, Promise<WorkspaceMember[]>>();

function loadMembers(workspaceId: number) {
  const cached = cache.get(workspaceId);
  if (cached) return cached;

  const request = authApi.getWorkspaceMembers(workspaceId).catch((error) => {
    cache.delete(workspaceId);
    throw error;
  });
  cache.set(workspaceId, request);
  return request;
}

export function useWorkspaceMembers() {
  const workspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);

  useEffect(() => {
    if (!workspaceId) return;
    let cancelled = false;
    loadMembers(workspaceId)
      .then((data) => {
        if (!cancelled) setMembers(data);
      })
      .catch(() => {
        if (!cancelled) setMembers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  return members;
}
