<script>
  import { page } from "$app/state";

  const home = {
    title: "Dusk Explorer",
    description:
      "Blocks, transactions, provisioners and staked DUSK on the Dusk network.",
  };
  // Only sitemap routes have a single address. Detail pages share a route
  // across all the IDs in their query strings.
  const pages = new Map([
    ["/", home],
    [
      "/blocks",
      {
        title: "Blocks | Dusk Explorer",
        description:
          "Browse the latest Dusk blocks by height and see who produced each block, its rewards and transaction fees.",
      },
    ],
    [
      "/transactions",
      {
        title: "Transactions | Dusk Explorer",
        description:
          "Browse recent Dusk transactions and open a transaction to check its status, amount and fee.",
      },
    ],
    [
      "/provisioners",
      {
        title: "Provisioners | Dusk Explorer",
        description:
          "View Dusk provisioners ranked by stake and check their staked DUSK and rewards.",
      },
    ],
  ]);
  const route = $derived(page.route.id ?? "");
  const { title, description } = $derived(pages.get(route) ?? home);
  const url = $derived(
    pages.has(route)
      ? `https://explorer.dusk.network${route === "/" ? "" : route}/`
      : null,
  );
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  {#if url}
    <link rel="canonical" href={url} />
    <meta property="og:url" content={url} />
  {/if}
</svelte:head>
