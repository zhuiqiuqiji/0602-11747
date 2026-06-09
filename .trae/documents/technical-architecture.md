## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        A["Vue3 应用"] --> B["游戏场地 Canvas"]
        A --> C["HUD 组件"]
        A --> D["结算页面"]
    end
    subgraph "游戏引擎层"
        E["GameLoop 游戏主循环"] --> F["PhysicsEngine 物理引擎"]
        E --> G["CollisionSystem 碰撞检测"]
        E --> H["AISystem AI控制"]
    end
    subgraph "数据层"
        I["GameState 游戏状态"]
        J["BumperCar 碰碰车模型"]
        K["ScoreManager 得分管理"]
    end
    B --> E
    F --> J
    G --> J
    H --> J
    I --> A
    K --> I
```

## 2. 技术说明
- **前端**: Vue3@3 + TypeScript + Canvas 2D + TailwindCSS@3 + Vite
- **初始化工具**: vite-init (vue-ts 模板)
- **后端**: 无（纯前端游戏）
- **数据**: 内存状态管理，无数据库

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 游戏主页面（场地 + HUD + 结算弹窗） |

## 4. 核心模块设计

### 4.1 游戏引擎
- **GameLoop**: 使用 requestAnimationFrame 驱动60fps游戏循环
- **PhysicsEngine**: 2D物理模拟（速度、加速度、摩擦力、弹性碰撞）
- **CollisionSystem**: 圆形碰撞检测（车与车、车与围栏）
- **AISystem**: AI碰碰车行为（追击最近车辆、避障、随机游走）

### 4.2 碰碰车模型
```typescript
interface BumperCar {
  id: number
  x: number
  y: number
  angle: number
  speed: number
  maxSpeed: number
  acceleration: number
  friction: number
  radius: number
  color: string
  glowColor: string
  score: number
  isStunned: boolean
  stunTimer: number
  isPlayer: boolean
  name: string
  trail: { x: number; y: number; alpha: number }[]
}
```

### 4.3 碰撞规则
- 车与车碰撞：弹性碰撞公式，计算碰撞后速度和方向
- 撞击判定：主动撞击方（速度更快的一方）+10分
- 被撞击方：眩晕1.5秒，车辆闪烁，无法操控
- 车与围栏碰撞：速度反转+衰减，围栏形变动画

### 4.4 AI行为
- 追击模式：朝最近车辆方向加速
- 碰撞规避：被眩晕后短暂随机方向移动
- 随机扰动：定期微调方向，增加不可预测性

### 4.5 渲染系统
- Canvas 2D 渲染
- 图层顺序：地面网格 → 拖尾 → 碰碰车 → 碰撞特效 → 围栏
- 粒子系统：碰撞时生成粒子爆炸效果

## 5. 文件结构
```
src/
├── App.vue                    # 主入口
├── main.ts                    # 应用初始化
├── components/
│   ├── GameCanvas.vue         # 游戏Canvas组件
│   ├── GameHUD.vue            # HUD覆盖层
│   ├── CountdownOverlay.vue   # 开始倒计时
│   └── ResultModal.vue        # 结算弹窗
├── composables/
│   ├── useGameLoop.ts         # 游戏主循环
│   └── useKeyboard.ts         # 键盘输入
├── game/
│   ├── engine.ts              # 游戏引擎（主控）
│   ├── physics.ts             # 物理引擎
│   ├── collision.ts           # 碰撞检测
│   ├── ai.ts                  # AI控制器
│   ├── renderer.ts            # Canvas渲染器
│   ├── particles.ts           # 粒子系统
│   └── types.ts               # 类型定义
└── utils/
    └── helpers.ts             # 工具函数
```
