package es.salesianos.gradebook.domain.model;

/** ENUM-002. How an assessment tool counts when assessing students. */
public enum Classification {
    /** Regular tool used for the student's evaluation. */
    MANDATORY,
    /** Optional tool that lets students improve their grade. */
    EXTRA,
    /** Tool for the teacher's own procedures; not used for evaluation. */
    DUMMY
}
