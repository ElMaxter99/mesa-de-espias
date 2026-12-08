"use client";
import { notFound } from "next/navigation";
import { AppNav, Page, useMe } from "@/components/shell";
import { Skeleton } from "@/components/ui";

/** Solo el superadmin ve /admin; para el resto es como si no existiera. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { me } = useMe();
  if (me === undefined) return <Page><div className="pt-24"><Skeleton h={120} /></div></Page>;
  if (!me || me.role !== "super") notFound();
  return (
    <Page width={1000}>
      <AppNav me={me} area="admin" />
      <main className="flex flex-col gap-6">{children}</main>
    </Page>
  );
}
