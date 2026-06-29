import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock next-auth/react
vi.mock("next-auth/react", () => ({
  useSession: vi.fn(() => ({ data: null, status: "unauthenticated" })),
  signIn: vi.fn(),
  signOut: vi.fn(),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock @vis.gl/react-google-maps
vi.mock("@vis.gl/react-google-maps", () => ({
  APIProvider: ({ children }: { children: React.ReactNode }) => children,
  Map: ({ children }: { children: React.ReactNode }) => children,
  useMap: vi.fn(() => null),
  AdvancedMarker: ({ children }: { children: React.ReactNode }) => children,
  InfoWindow: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock swr
vi.mock("swr", () => ({
  default: vi.fn(() => ({ data: undefined, error: undefined, isLoading: false })),
  useSWRConfig: vi.fn(() => ({ mutate: vi.fn() })),
}));

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })),
  usePathname: vi.fn(() => "/"),
}));
