// Pipeline stages that write the result to a collection, so a pipeline with one is no longer a read.
export const WRITING_PIPELINE_STAGES: readonly string[] = ['$out', '$merge'];
