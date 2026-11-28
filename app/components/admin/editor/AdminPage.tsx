"use client";
import type { CoupleNames, FamilyNames } from "@/app/content/couple";
import InvitationView from "@/app/components/invitation/InvitationView";
import AdminEditor from "./AdminEditor";
import type { EditorSection } from "./types";

export default function AdminPage({ couple, family }: { couple: CoupleNames; family: FamilyNames }) {
  function Preview({ sections }: { sections: EditorSection[] }) {
    return <InvitationView sections={sections} couple={couple} family={family} preview />;
  }
  return <AdminEditor Preview={Preview} />;
}
