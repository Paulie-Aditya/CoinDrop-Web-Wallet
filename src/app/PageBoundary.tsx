import { Component, Suspense, type ReactNode } from "react";
import { CoinLoader } from "../components/CoinLoader";
import { StateBlock } from "../components/StateBlock";
import { startOver } from "./pages";

interface Props {
  /** where they are: going somewhere else clears the error */
  path: string;
  children: ReactNode;
}

/** Around the pages, whose files arrive on their own. Moving between pages keeps the old one
 *  up until the next is here; the loader is only for the very first. */
export class PageBoundary extends Component<Props, { failedAt: string | null }> {
  state = { failedAt: null };

  static getDerivedStateFromError() {
    return { failedAt: window.location.pathname };
  }

  componentDidUpdate(before: Props) {
    if (before.path !== this.props.path && this.state.failedAt !== null) this.setState({ failedAt: null });
  }

  render() {
    if (this.state.failedAt !== null) {
      return (
        <StateBlock tone="error" title="Couldn't open this page" onRetry={() => void startOver()}>
          Check your connection and try again.
        </StateBlock>
      );
    }
    return <Suspense fallback={<CoinLoader label="Loading" />}>{this.props.children}</Suspense>;
  }
}
