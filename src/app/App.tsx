import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth } from "./RequireAuth";
import {
  AuthCallback, BulkSend, Deposit, History, Landing, Login, NotFound, Overlay, Profile, Send, Swap, TipPage, Wallet, Withdraw,
  WithdrawStatus,
} from "./pages";
import { PageBoundary } from "./PageBoundary";

function Pages() {
  const { pathname } = useLocation();
  return (
    <PageBoundary path={pathname}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route
          path="/wallet"
          element={
            <RequireAuth>
              <Wallet />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/profile"
          element={
            <RequireAuth>
              <Profile />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/send"
          element={
            <RequireAuth>
              <Send />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/send/bulk"
          element={
            <RequireAuth>
              <BulkSend />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/deposit"
          element={
            <RequireAuth>
              <Deposit />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/withdraw"
          element={
            <RequireAuth>
              <Withdraw />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/withdraw/:id"
          element={
            <RequireAuth>
              <WithdrawStatus />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/swap"
          element={
            <RequireAuth>
              <Swap />
            </RequireAuth>
          }
        />
        <Route
          path="/wallet/history"
          element={
            <RequireAuth>
              <History />
            </RequireAuth>
          }
        />
        <Route
          path="/overlay"
          element={
            <RequireAuth>
              <Overlay />
            </RequireAuth>
          }
        />
        <Route path="/tip/:publicId" element={<TipPage />} />
        <Route path="/dashboard" element={<Navigate to="/wallet" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PageBoundary>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Pages />
    </BrowserRouter>
  );
}
