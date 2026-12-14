<script>
  import { networks } from "@dusk-network/networks";

  import { addBasePath } from "#lib/navigation/index.js";
  import { Anchor } from "@duskit/components";
  import { networkOf } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";
  import "./Footer.css";

  const currentYear = new Date().getFullYear();

  // The build's commit: its build info is the commit, then the build's date.
  const [commit] = import.meta.env.APP_BUILD_INFO.split(" ");

  const { darkMode, nodeInfo } = $derived($appStore);
  const network = $derived(networkOf(nodeInfo.chain_id));

  // The explorers of the other networks, and the terms of who runs this one.
  const otherExplorers = $derived(
    Object.values(networks).flatMap(({ apps, label }) =>
      apps.explorer && apps.explorer !== network?.apps.explorer
        ? [{ label, url: apps.explorer }]
        : [],
    ),
  );
  const { privacyUrl, termsUrl } = $derived(
    (network ?? networks.mainnet).operator,
  );
</script>

<div class="footer">
  <div class="footer__copyright-container">
    <p>© 2018 - {currentYear} Dusk Network B.V. All Rights Reserved.</p>
    <p>v{import.meta.env.APP_VERSION} · {commit}</p>
  </div>
  <div class="footer__explorers-links-container">
    {#each otherExplorers as { label, url } (url)}
      <Anchor href={url} className="footer__link">{label}</Anchor>
    {/each}
  </div>

  <div class="footer__misc-links-container">
    <Anchor href={privacyUrl} className="footer__link">Privacy</Anchor>
    <Anchor href={termsUrl} className="footer__link">Terms</Anchor>
  </div>

  <Anchor href="https://dusk.network" className="footer__logo">
    <picture>
      <img
        src={addBasePath(darkMode ? "/dusk_logo_light.svg" : "/dusk_logo.svg")}
        alt="Dusk Logo"
        sizes="72px"
      />
    </picture>
  </Anchor>
</div>
