/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    // ui-spec.md shorthand routes; canonical paths live under /auth.
    return [
      { source: "/login", destination: "/auth/sign-in", permanent: false },
      { source: "/signup", destination: "/auth/sign-up", permanent: false },
    ];
  },
};

export default nextConfig;
