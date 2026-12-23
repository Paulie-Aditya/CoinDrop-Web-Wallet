import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RequireAuth } from "./RequireAuth";
import { Landing } from "../pages/Landing";
import { Login } from "../pages/Login";
import { AuthCallback } from "../pages/AuthCallback";
import { Wallet } from "../pages/Wallet";
import { Profile } from "../pages/Profile";
import { Send } from "../pages/Send";
import { BulkSend } from "../pages/BulkSend";
import { Deposit } from "../pages/Deposit";
import { Withdraw } from "../pages/Withdraw";
import { WithdrawStatus } from "../pages/WithdrawStatus";
import { Swap } from "../pages/Swap";
import { History } from "../pages/History";
import { Overlay } from "../pages/Overlay";
import { TipPage } from "../pages/TipPage";
import { NotFound } from "../pages/NotFound";

export function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
