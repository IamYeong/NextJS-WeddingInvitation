This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/(home)/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Component Tests

- Open `/test` to see the component test list.
- Select an item to view only that component at `/test/[slug]`.
- Add an entry to `app/components/component-tests/registry.ts` to register a new component. The list and preview route use the same registry.
- Previews use the existing APIs and login session. Posting comments or logging in has the same effect as on the home page.
- `/test/guestbook` previews the stacked-card guestbook. Writing requires social login; selecting a preset card posts its fixed message with a generated anonymous nickname. Messages are shown five per page.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### 연락처와 은행명

기존 가족 정보 시트의 `B1:C6` 이름과 계좌번호는 그대로 사용합니다. 은행명과 전화번호를 표시하려면 같은 스프레드시트의 `database` 시트에 별도 표를 만듭니다. `U`열은 구분을 위해 비우고 `V1:X1`에 `role`, `bank_name`, `phone`을 차례로 입력합니다. 2행부터 `groom`, `groomFather`, `groomMother`, `bride`, `brideFather`, `brideMother` 중 해당 역할과 실제 은행명, 전화번호를 입력합니다. 없는 항목은 비워 둘 수 있습니다. 전화번호는 앞자리 0이 보존되도록 셀 서식을 텍스트로 지정하세요. 정확한 헤더가 없으면 기존 계좌 표시가 유지되고 연락처는 표시되지 않습니다.
