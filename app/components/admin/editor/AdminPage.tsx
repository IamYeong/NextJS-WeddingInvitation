"use client";
import type { CoupleNames } from "@/app/content/couple";
import InvitationView from "@/app/components/invitation/InvitationView";
import AdminEditor from "./AdminEditor";
import type { EditorSection } from "./types";

export default function AdminPage({ couple }: { couple: CoupleNames }) {
  function Preview({ sections }: { sections: EditorSection[] }) {
    return <InvitationView sections={sections} couple={couple} preview />;
  }
  return <AdminEditor Preview={Preview} />;
}
