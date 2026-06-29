"use client";

import { useState } from "react";
import useSWR from "swr";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { promoteAction } from "@/app/actions/admin";

interface User {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  createdAt: string;
  role: string;
}

const fetcher = (url: string): Promise<User[]> =>
  fetch(url).then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); });

export function UserManagement() {
  const { data, error, isLoading, mutate } = useSWR<User[]>("/api/users", fetcher);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [promoting, setPromoting] = useState(false);

  async function handlePromote() {
    if (!selectedUser) return;
    setPromoting(true);
    const result = await promoteAction(selectedUser.id);
    setPromoting(false);
    setSelectedUser(null);
    if (result.success) {
      toast.success(`${selectedUser.name ?? selectedUser.email} promoted to Repairer`);
      mutate();
    } else {
      toast.error(result.error?.message ?? "Couldn't promote user. Try again.");
    }
  }

  if (error) {
    return <p className="text-sm text-stone-500">Couldn&apos;t load user list. Refresh the page.</p>;
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead className="w-[100px]">Joined</TableHead>
            <TableHead className="w-[80px]">Role</TableHead>
            <TableHead className="w-[160px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {Array.from({ length: 5 }).map((__, j) => (
                  <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                ))}
              </TableRow>
            ))
          ) : !data || data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-sm text-stone-500">
                No citizens to promote.
              </TableCell>
            </TableRow>
          ) : (
            data.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="text-sm text-stone-900">{user.name ?? "—"}</TableCell>
                <TableCell className="text-xs text-stone-600">{user.email}</TableCell>
                <TableCell className="text-xs text-stone-500">
                  {format(new Date(user.createdAt), "dd MMM yy")}
                </TableCell>
                <TableCell>
                  <span className="text-xs bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded">
                    {user.role}
                  </span>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    className="bg-amber-500 hover:bg-amber-600 text-white text-xs"
                    onClick={() => setSelectedUser(user)}
                  >
                    Promote to Repairer
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={!!selectedUser} onOpenChange={(o) => !o && setSelectedUser(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Promote to Repairer?</DialogTitle>
            <DialogDescription>
              Promote {selectedUser?.name ?? selectedUser?.email} from Citizen to Repairer? They will gain access to the repair queue and claim capabilities.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setSelectedUser(null)}>
              Keep as Citizen
            </Button>
            <Button
              className="bg-amber-500 hover:bg-amber-600 text-white"
              onClick={handlePromote}
              disabled={promoting}
            >
              {promoting ? "Promoting..." : "Confirm Promotion"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
