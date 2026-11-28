export type MediaReference = {
  id: string;
  url: string;
  type: "image" | "video";
  alt: string;
};

export type InvitationSection = {
  id: string;
  component: string;
  media: MediaReference[];
};

export type Invitation = {
  sections: InvitationSection[];
  updatedAt: string;
};
