package es.salesianos.gradebook.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class StageTest {

    @Test
    void levelRangesFollowCon005() {
        assertThat(Stage.PRIMARIA.isValidLevel(6)).isTrue();
        assertThat(Stage.PRIMARIA.isValidLevel(7)).isFalse();
        assertThat(Stage.ESO.isValidLevel(4)).isTrue();
        assertThat(Stage.ESO.isValidLevel(5)).isFalse();
        assertThat(Stage.BACHILLERATO.isValidLevel(2)).isTrue();
        assertThat(Stage.BACHILLERATO.isValidLevel(3)).isFalse();
        assertThat(Stage.ESO.isValidLevel(0)).isFalse();
    }
}
