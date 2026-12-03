package es.salesianos.gradebook.domain.model;

/** ENUM-001. Educational stage; restricts the valid course level (CON-005 / BRU-008). */
public enum Stage {
    PRIMARIA(6),
    ESO(4),
    BACHILLERATO(2);

    private final int maxLevel;

    Stage(int maxLevel) {
        this.maxLevel = maxLevel;
    }

    public int maxLevel() {
        return maxLevel;
    }

    /** CON-005: PRIMARIA 1–6, ESO 1–4, BACHILLERATO 1–2. */
    public boolean isValidLevel(int level) {
        return level >= 1 && level <= maxLevel;
    }
}
