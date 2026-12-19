/*
 * React's fixtures for the actions group's scenarios (`@weiui/scenarios`, `actionsFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { ActionsFixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import { AppBar, AppBarBrand, AppBarLink, AppBarNav } from "../../components/AppBar";
import { BottomNav, BottomNavItem } from "../../components/BottomNav";
import { Breadcrumb, BreadcrumbItem, BreadcrumbSeparator } from "../../components/Breadcrumb";
import { Button } from "../../components/Button";
import { ButtonGroup } from "../../components/ButtonGroup";
import { Chip } from "../../components/Chip";
import { Grid } from "../../components/Grid";
import { Link } from "../../components/Link";
import { Stack } from "../../components/Stack";

function ButtonFixture() {
  const [saves, setSaves] = useState(0);
  const [uploads, setUploads] = useState(0);
  const [bold, setBold] = useState(false);
  const [loading, setLoading] = useState(false);
  return (
    <>
      <Button onClick={() => setSaves((count) => count + 1)}>Save</Button>
      <Button aria-pressed={bold} onClick={() => setBold((on) => !on)}>
        Bold
      </Button>
      <Button disabled onClick={() => setSaves(-1)}>
        Delete
      </Button>
      <Button
        loading={loading}
        onClick={() => {
          setUploads((count) => count + 1);
          setLoading(true);
        }}
      >
        Upload
      </Button>
      <Button onClick={() => setLoading(false)}>Finish upload</Button>
      <p role="status" aria-label="Activity">
        Saves: {saves}, uploads: {uploads}
      </p>
    </>
  );
}

function ButtonGroupFixture() {
  return (
    <>
      <ButtonGroup aria-label="History">
        <Button>Undo</Button>
        <Button disabled>Redo</Button>
        <Button>Repeat</Button>
      </ButtonGroup>
      <Button>After</Button>
    </>
  );
}

function LinkFixture() {
  const [followed, setFollowed] = useState("none");
  return (
    <>
      <Link href="#details" onClick={() => setFollowed("Details")}>
        Details
      </Link>
      <Link href="https://example.com/docs">Docs</Link>
      <Link href="#home" aria-current="page">
        Home
      </Link>
      <p role="status" aria-label="Followed">
        {followed}
      </p>
    </>
  );
}

function BreadcrumbFixture() {
  return (
    <Breadcrumb>
      <BreadcrumbItem>
        <Link href="#home">Home</Link>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem>
        <Link href="#products">Products</Link>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem active>Laptop</BreadcrumbItem>
    </Breadcrumb>
  );
}

function BreadcrumbCollapsedFixture() {
  return (
    <Breadcrumb maxItems={3}>
      {["Home", "Products", "Computers", "Laptops"].flatMap((page) => [
        <BreadcrumbItem key={page}>
          <Link href={`#${page.toLowerCase()}`}>{page}</Link>
        </BreadcrumbItem>,
        <BreadcrumbSeparator key={`${page}-separator`} />,
      ])}
      <BreadcrumbItem active>Ultrabook</BreadcrumbItem>
    </Breadcrumb>
  );
}

function BottomNavFixture() {
  const [page, setPage] = useState("home");
  return (
    <BottomNav value={page} onValueChange={setPage}>
      <BottomNavItem value="home" label="Home" icon="⌂" />
      <BottomNavItem value="search" label="Search" icon="⌕" badge={3} />
      <BottomNavItem value="profile" label="Profile" icon="☺" />
    </BottomNav>
  );
}

function AppBarFixture() {
  const [page, setPage] = useState("Overview");
  return (
    <AppBar>
      <AppBarBrand>Acme</AppBarBrand>
      <AppBarNav aria-label="Main">
        {["Overview", "Pricing", "Blog"].map((name) => (
          <AppBarLink key={name} active={page === name} onClick={() => setPage(name)}>
            {name}
          </AppBarLink>
        ))}
      </AppBarNav>
    </AppBar>
  );
}

function ChipFixture() {
  const [chips, setChips] = useState(["Design", "Research"]);
  const [vegan, setVegan] = useState(false);
  const [starred, setStarred] = useState(false);
  return (
    <>
      {chips.map((chip) => (
        <Chip key={chip} onRemove={() => setChips((all) => all.filter((each) => each !== chip))}>
          {chip}
        </Chip>
      ))}
      <Chip aria-pressed={vegan} onClick={() => setVegan((on) => !on)}>
        Vegan
      </Chip>
      <Chip aria-pressed={false} disabled onClick={() => {}}>
        Gluten-free
      </Chip>
      <Chip disabled onRemove={() => {}}>
        Archived
      </Chip>
      <Chip icon="★" aria-pressed={starred} onClick={() => setStarred((on) => !on)}>
        Starred
      </Chip>
      <Button>After</Button>
    </>
  );
}

function ButtonIconsFixture() {
  return (
    <>
      <Button startIcon="★" endIcon="→">
        Save
      </Button>
      <Button iconOnly aria-label="Close" startIcon="✕" />
      <Stack>
        <Button iconOnly aria-label="Close in column" startIcon="✕" />
      </Stack>
      <Stack direction="row">
        <Button iconOnly aria-label="Close in row" startIcon="✕" />
      </Stack>
      <Grid columns={1}>
        <Button iconOnly aria-label="Close in grid" startIcon="✕" />
      </Grid>
    </>
  );
}

export const actionsFixtures: Record<ActionsFixtureName, ComponentType> = {
  button: ButtonFixture,
  "button-icons": ButtonIconsFixture,
  "button-group": ButtonGroupFixture,
  link: LinkFixture,
  breadcrumb: BreadcrumbFixture,
  "breadcrumb-collapsed": BreadcrumbCollapsedFixture,
  "bottom-nav": BottomNavFixture,
  "app-bar": AppBarFixture,
  chip: ChipFixture,
};
