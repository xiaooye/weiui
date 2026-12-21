/*
 * Vue's fixtures for the scenarios of buttons, links and the navigation bars built of them.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, ref } from "vue";
import { fixture } from "./shared";

export const actionsFixtures: Partial<Record<FixtureName, Component>> = {
  button: fixture(
    `
    <Button @click="saves++">Save</Button>
    <Button :aria-pressed="bold ? 'true' : 'false'" @click="bold = !bold">Bold</Button>
    <Button disabled @click="saves += 100">Delete</Button>
    <Button :loading="uploading" @click="uploads++; uploading = true">Upload</Button>
    <Button @click="uploading = false">Finish upload</Button>
    <p role="status" aria-label="Activity">Saves: {{ saves }}, uploads: {{ uploads }}</p>
  `,
    () => ({ saves: ref(0), uploads: ref(0), bold: ref(false), uploading: ref(false) }),
  ),
  "button-icons": fixture(`
    <Button>
      <template #startIcon>★</template>
      Save
      <template #endIcon>→</template>
    </Button>
    <Button icon-only aria-label="Close"><template #startIcon>✕</template></Button>
    <Stack>
      <Button icon-only aria-label="Close in column"><template #startIcon>✕</template></Button>
    </Stack>
    <Stack direction="row">
      <Button icon-only aria-label="Close in row"><template #startIcon>✕</template></Button>
    </Stack>
    <Grid :columns="1">
      <Button icon-only aria-label="Close in grid"><template #startIcon>✕</template></Button>
    </Grid>
  `),
  "button-group": fixture(`
    <ButtonGroup aria-label="History">
      <Button>Undo</Button>
      <Button disabled>Redo</Button>
      <Button>Repeat</Button>
    </ButtonGroup>
    <button type="button">After</button>
  `),
  link: fixture(
    `
    <Link href="#details" @click="followed = 'Details'">Details</Link>
    <Link href="https://example.com/docs">Docs</Link>
    <Link href="#home" aria-current="page">Home</Link>
    <p role="status" aria-label="Followed">{{ followed }}</p>
  `,
    () => ({ followed: ref("none") }),
  ),
  breadcrumb: fixture(`
    <Breadcrumb>
      <BreadcrumbItem><Link href="#home">Home</Link></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem><Link href="#products">Products</Link></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem active>Laptop</BreadcrumbItem>
    </Breadcrumb>
  `),
  "breadcrumb-collapsed": fixture(`
    <Breadcrumb :max-items="3">
      <template v-for="page in ['Home', 'Products', 'Computers', 'Laptops']" :key="page">
        <BreadcrumbItem><Link :href="'#' + page.toLowerCase()">{{ page }}</Link></BreadcrumbItem>
        <BreadcrumbSeparator />
      </template>
      <BreadcrumbItem active>Ultrabook</BreadcrumbItem>
    </Breadcrumb>
  `),
  "bottom-nav": fixture(
    `
    <BottomNav v-model="page">
      <BottomNavItem value="home" label="Home"><template #icon>⌂</template></BottomNavItem>
      <BottomNavItem value="search" label="Search">
        <template #icon>⌕</template>
        <template #badge>3</template>
      </BottomNavItem>
      <BottomNavItem value="profile" label="Profile"><template #icon>☺</template></BottomNavItem>
    </BottomNav>
  `,
    () => ({ page: ref("home") }),
  ),
  "app-bar": fixture(
    `
    <AppBar>
      <AppBarBrand>Acme</AppBarBrand>
      <AppBarNav aria-label="Main">
        <AppBarLink
          v-for="name in ['Overview', 'Pricing', 'Blog']"
          :key="name"
          :active="page === name"
          @click="page = name"
        >{{ name }}</AppBarLink>
      </AppBarNav>
    </AppBar>
  `,
    () => ({ page: ref("Overview") }),
  ),
  chip: fixture(
    `
    <Chip v-for="chip in chips" :key="chip" @remove="chips = chips.filter((each) => each !== chip)">{{ chip }}</Chip>
    <Chip :aria-pressed="vegan ? 'true' : 'false'" @click="vegan = !vegan">Vegan</Chip>
    <Chip aria-pressed="false" disabled @click="() => {}">Gluten-free</Chip>
    <Chip disabled @remove="() => {}">Archived</Chip>
    <Chip :aria-pressed="starred ? 'true' : 'false'" @click="starred = !starred"><template #icon>★</template>Starred</Chip>
    <Button>After</Button>
  `,
    () => ({ chips: ref(["Design", "Research"]), vegan: ref(false), starred: ref(false) }),
  ),
};
