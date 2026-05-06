export function HomePage() {
  return (
    <>
      <header role="banner" className="fr-header">
        <div className="fr-header__body">
          <div className="fr-container">
            <div className="fr-header__body-row">
              <div className="fr-header__brand fr-enlarge-link">
                <div className="fr-header__brand-top">
                  <div className="fr-header__logo">
                    <p className="fr-logo">
                      Republique
                      <br />
                      Francaise
                    </p>
                  </div>
                </div>
                <div className="fr-header__service">
                  <p className="fr-header__service-title">HUB App v2</p>
                  <p className="fr-header__service-tagline">
                    Cartographie du Systeme d'Information
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="hub-page">
        <section className="hub-panel">
          <h1>HUB App v2</h1>
        </section>
      </main>
    </>
  );
}
