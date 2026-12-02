import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5EEDD] px-4">
      <SignIn
        appearance={{
          elements: {
            rootBox: 'mx-auto',
            card: 'border border-[#DFD5C0] bg-[#FAF7F0] shadow-none rounded-xl',
          },
        }}
        routing="path"
        path="/admin/sign-in"
        signUpUrl="/admin/sign-in"
      />
    </div>
  )
}
