export type Photo = { src: string; alt: string; type?: "image" | "video" };
export type LetterMode = "handwriting" | "text";

export type Person = {
  name: string;
  englishName?: string;
  photo?: Photo;
  familyDescription?: string;
};

export type Letter = {
  message?: string;
  image?: Photo;
  sender?: string;
};
