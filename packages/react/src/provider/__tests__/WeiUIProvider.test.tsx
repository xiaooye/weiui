import { act, render, screen } from "@testing-library/react";
import { formatFor } from "@weiui/core";
import { ar } from "@weiui/core/locales/ar";
import { zhCN } from "@weiui/core/locales/zh-CN";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Alert,
  Button,
  CommandPalette,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "../..";
import { outside } from "../config";
import { useStrings, useWeiUI, WeiUIProvider } from "../WeiUIProvider";

function Group() {
  return <span>{useStrings("toast").strings.region}</span>;
}

function Probe() {
  const { locale, dir, strings, format } = useWeiUI();
  return (
    <span>{[locale, dir, strings.dialog.close, strings.rating.value(3, format)].join(" | ")}</span>
  );
}

describe("WeiUIProvider", () => {
  it("renders children", () => {
    render(
      <WeiUIProvider>
        <span>hello</span>
      </WeiUIProvider>,
    );
    expect(screen.getByText("hello")).toBeInTheDocument();
  });

  it("gives the English table outside any provider", () => {
    render(<Probe />);
    expect(screen.getByText("en-US | ltr | Close | 3 stars")).toBeInTheDocument();
  });

  it("takes partial overrides over the outer provider's, group by group", () => {
    render(
      <WeiUIProvider strings={{ dialog: { close: "Fermer" } }} locale="fr">
        <WeiUIProvider strings={{ rating: { value: (stars) => `${stars} étoiles` } }}>
          <Probe />
        </WeiUIProvider>
      </WeiUIProvider>,
    );
    expect(screen.getByText("fr | ltr | Fermer | 3 étoiles")).toBeInTheDocument();
  });

  it("takes a locale pack whole, its direction included", () => {
    render(
      <WeiUIProvider {...ar}>
        <Probe />
      </WeiUIProvider>,
    );
    expect(screen.getByText(/^ar \| rtl \|/)).toBeInTheDocument();
    render(
      <WeiUIProvider locale="he">
        <Probe />
      </WeiUIProvider>,
    );
    expect(screen.getByText(/^he \| rtl \| Close/)).toBeInTheDocument();
  });

  it("reaches the components' own text, Core's included, in the locale", () => {
    render(
      <WeiUIProvider {...zhCN}>
        <Pagination totalPages={3} page={1} onPageChange={() => {}} />
        <Alert dismissible>提示</Alert>
        <Spinner />
      </WeiUIProvider>,
    );
    expect(screen.getByRole("navigation")).toHaveAccessibleName(zhCN.strings.pagination.label);
    expect(screen.getByRole("button", { name: zhCN.strings.pagination.next })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: zhCN.strings.alert.dismiss })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: zhCN.strings.spinner.label })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: zhCN.strings.pagination.page(2, formatFor("zh-CN")) }),
    ).toBeInTheDocument();
  });

  it("renders the same on the server", () => {
    expect(
      renderToString(
        <WeiUIProvider {...zhCN}>
          <Group />
        </WeiUIProvider>,
      ),
    ).toContain(zhCN.strings.toast.region);
  });
});

/** A Spinner, an open Dialog, a Select and an open CommandPalette. */
function Page() {
  return (
    <>
      <Spinner />
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
          <DialogClose />
        </DialogContent>
      </Dialog>
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
        </SelectContent>
      </Select>
      <CommandPalette open items={[]} label="Commands" />
    </>
  );
}

describe("built-in strings", () => {
  it("are the English defaults with no provider around the components", () => {
    render(<Page />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close", hidden: true })).toBeInTheDocument();
    expect(screen.getByText("Select…")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Type a command or search…")).toBeInTheDocument();
    // No provider, no table: each component brought its own group.
    expect(outside.strings).toBeUndefined();
  });

  it("are the locale pack's inside a provider given `zh-CN`", () => {
    render(
      <WeiUIProvider {...zhCN}>
        <Page />
      </WeiUIProvider>,
    );
    expect(screen.getByRole("status", { name: "加载中" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "关闭", hidden: true })).toBeInTheDocument();
    expect(screen.getByText("请选择…")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("输入命令或搜索…")).toBeInTheDocument();
  });

  it("are a provider's own entries over the outer provider's, and over the defaults", () => {
    render(
      <WeiUIProvider {...zhCN}>
        <WeiUIProvider strings={{ dialog: { close: "收起" } }}>
          <Page />
        </WeiUIProvider>
      </WeiUIProvider>,
    );
    expect(screen.getByRole("button", { name: "收起", hidden: true })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "加载中" })).toBeInTheDocument();
  });

  it("says a loading Button's status in the provider's language", async () => {
    const { rerender } = render(
      <WeiUIProvider {...zhCN}>
        <Button loading={false}>保存</Button>
      </WeiUIProvider>,
    );
    rerender(
      <WeiUIProvider {...zhCN}>
        <Button loading>保存</Button>
      </WeiUIProvider>,
    );
    await act(() => new Promise((done) => setTimeout(done, 40)));
    expect(document.getElementById("wui-live-region-polite")?.textContent).toBe("加载中");
  });
});
