# Teacher Calibration Dataset Specification

Before removing the `"beta"` label from AI writing/speaking estimates, place AECS-teacher-marked evaluation samples in `docs/calibration/samples.json`:

```json
{
  "writing": [
    { "id": "w-01", "prompt": "...", "submission": "...", "teacherScore": 6.5, "aiScore": 6.5 }
  ],
  "speaking": [
    { "id": "s-01", "prompt": "...", "transcript": "...", "teacherScore": 6.0, "aiScore": 6.5 }
  ]
}
```

Requirements:
- At least `30` real `writing` samples and `30` real `speaking` samples graded independently by AECS teachers.
- Run `node scripts/eval-teacher-calibration.mjs` to compute Writing/Speaking MAE and within-0.5 agreement.
- Until `samples.json` is supplied and passes calibration (`MAE <= 0.75`), AI scoring reports remain marked **beta** and **unofficial practice estimate**.
