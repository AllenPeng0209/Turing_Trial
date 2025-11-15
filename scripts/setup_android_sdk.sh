#!/bin/bash

# WSL Android SDK 完整配置脚本

echo "=== WSL Android SDK 配置脚本 ==="
echo ""

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. 检测用户主目录
USER_HOME=$HOME
ANDROID_SDK_DIR="$USER_HOME/Android/Sdk"
ANDROID_HOME="$ANDROID_SDK_DIR"
ANDROID_SDK_ROOT="$ANDROID_SDK_DIR"

echo "用户主目录: $USER_HOME"
echo "Android SDK 目录: $ANDROID_SDK_DIR"
echo ""

# 2. 检查是否已安装 Android SDK
if [ -d "$ANDROID_SDK_DIR" ] && [ -f "$ANDROID_SDK_DIR/platform-tools/adb" ]; then
    echo -e "${GREEN}✅ 检测到已安装的 Android SDK${NC}"
    echo "   路径: $ANDROID_SDK_DIR"
else
    echo -e "${YELLOW}⚠️  未检测到 Android SDK，需要安装${NC}"
    echo ""
    echo "请选择安装方式："
    echo "1. 使用命令行工具安装（推荐，需要网络）"
    echo "2. 手动安装（从 Android Studio 或下载 SDK）"
    echo "3. 使用 Windows 上的 Android SDK（需要配置路径映射）"
    echo ""
    read -p "请选择 (1/2/3，默认1): " install_choice
    install_choice=${install_choice:-1}
    
    case $install_choice in
        1)
            echo ""
            echo "正在安装 Android SDK..."
            
            # 创建目录
            mkdir -p "$ANDROID_SDK_DIR"
            cd "$ANDROID_SDK_DIR"
            
            # 检查是否有命令行工具
            if ! command -v wget &> /dev/null && ! command -v curl &> /dev/null; then
                echo -e "${RED}❌ 需要安装 wget 或 curl${NC}"
                echo "运行: sudo apt-get update && sudo apt-get install -y wget curl unzip"
                exit 1
            fi
            
            # 下载命令行工具
            echo "正在下载 Android SDK 命令行工具..."
            if command -v wget &> /dev/null; then
                wget -q https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip -O cmdline-tools.zip
            else
                curl -L https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip -o cmdline-tools.zip
            fi
            
            if [ ! -f cmdline-tools.zip ]; then
                echo -e "${RED}❌ 下载失败，请检查网络连接${NC}"
                exit 1
            fi
            
            # 解压并安装
            echo "正在解压..."
            mkdir -p cmdline-tools
            unzip -q cmdline-tools.zip -d cmdline-tools
            mv cmdline-tools/cmdline-tools cmdline-tools/latest
            rm cmdline-tools.zip
            
            # 安装必要的 SDK 组件
            echo "正在安装 SDK 组件（这可能需要几分钟）..."
            "$ANDROID_SDK_DIR/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$ANDROID_SDK_DIR" \
                "platform-tools" \
                "platforms;android-34" \
                "build-tools;34.0.0" \
                "emulator" \
                "system-images;android-34;google_apis;x86_64" \
                --no_https || {
                echo -e "${YELLOW}⚠️  如果安装失败，可能需要接受许可证${NC}"
                echo "运行: $ANDROID_SDK_DIR/cmdline-tools/latest/bin/sdkmanager --licenses"
            }
            ;;
        2)
            echo ""
            echo "请按照以下步骤手动安装："
            echo "1. 在 Windows 上安装 Android Studio"
            echo "2. 打开 Android Studio -> Settings -> Appearance & Behavior -> System Settings -> Android SDK"
            echo "3. 复制 SDK Location 路径"
            echo "4. 在 WSL 中创建符号链接或复制到 WSL 文件系统"
            echo ""
            echo "或者："
            echo "1. 下载 Android SDK: https://developer.android.com/studio#command-tools"
            echo "2. 解压到: $ANDROID_SDK_DIR"
            echo ""
            read -p "安装完成后按 Enter 继续..."
            ;;
        3)
            echo ""
            echo "使用 Windows 上的 Android SDK..."
            echo "请提供 Windows 上的 Android SDK 路径"
            echo "例如: /mnt/c/Users/YourName/AppData/Local/Android/Sdk"
            read -p "Windows SDK 路径: " windows_sdk_path
            
            if [ ! -d "$windows_sdk_path" ]; then
                echo -e "${RED}❌ 路径不存在: $windows_sdk_path${NC}"
                exit 1
            fi
            
            # 创建符号链接
            mkdir -p "$(dirname "$ANDROID_SDK_DIR")"
            if [ -L "$ANDROID_SDK_DIR" ] || [ -d "$ANDROID_SDK_DIR" ]; then
                rm -rf "$ANDROID_SDK_DIR"
            fi
            ln -s "$windows_sdk_path" "$ANDROID_SDK_DIR"
            echo -e "${GREEN}✅ 已创建符号链接${NC}"
            ;;
    esac
fi

# 3. 验证 SDK 安装
if [ ! -f "$ANDROID_SDK_DIR/platform-tools/adb" ]; then
    echo -e "${RED}❌ Android SDK 未正确安装，adb 不存在${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Android SDK 已就绪${NC}"

# 4. 配置环境变量
echo ""
echo "正在配置环境变量..."

# 备份 .bashrc
if [ -f ~/.bashrc ]; then
    cp ~/.bashrc ~/.bashrc.backup.$(date +%Y%m%d_%H%M%S)
fi

# 删除旧的 Android 配置
sed -i '/# Android SDK Configuration/d' ~/.bashrc
sed -i '/export ANDROID_HOME=/d' ~/.bashrc
sed -i '/export ANDROID_SDK_ROOT=/d' ~/.bashrc
sed -i '/export PATH.*platform-tools/d' ~/.bashrc
sed -i '/export PATH.*emulator/d' ~/.bashrc

# 添加新的配置
echo "" >> ~/.bashrc
echo "# Android SDK Configuration" >> ~/.bashrc
echo "export ANDROID_HOME=\"$ANDROID_HOME\"" >> ~/.bashrc
echo "export ANDROID_SDK_ROOT=\"$ANDROID_SDK_ROOT\"" >> ~/.bashrc
echo "export PATH=\"\$PATH:\$ANDROID_HOME/platform-tools\"" >> ~/.bashrc
echo "export PATH=\"\$PATH:\$ANDROID_HOME/emulator\"" >> ~/.bashrc
echo "export PATH=\"\$PATH:\$ANDROID_HOME/tools\"" >> ~/.bashrc
echo "export PATH=\"\$PATH:\$ANDROID_HOME/tools/bin\"" >> ~/.bashrc

echo -e "${GREEN}✅ 已更新 ~/.bashrc${NC}"

# 5. 加载到当前 shell
export ANDROID_HOME="$ANDROID_HOME"
export ANDROID_SDK_ROOT="$ANDROID_SDK_ROOT"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
export PATH="$PATH:$ANDROID_HOME/emulator"
export PATH="$PATH:$ANDROID_HOME/tools"
export PATH="$PATH:$ANDROID_HOME/tools/bin"

echo -e "${GREEN}✅ 已加载环境变量到当前 shell${NC}"

# 6. 验证安装
echo ""
echo "=== 验证安装 ==="
echo "ANDROID_HOME: $ANDROID_HOME"
echo "ANDROID_SDK_ROOT: $ANDROID_SDK_ROOT"
echo ""

if command -v adb &> /dev/null; then
    ADB_VERSION=$(adb version | head -n 1)
    echo -e "${GREEN}✅ adb 可用: $ADB_VERSION${NC}"
else
    echo -e "${RED}❌ adb 不可用${NC}"
    exit 1
fi

# 7. 检查连接的设备
echo ""
echo "检查连接的 Android 设备..."
DEVICES=$(adb devices | grep -v "List" | grep "device" | wc -l)
if [ "$DEVICES" -gt 0 ]; then
    echo -e "${GREEN}✅ 检测到 $DEVICES 个设备${NC}"
    adb devices
else
    echo -e "${YELLOW}⚠️  未检测到连接的设备${NC}"
    echo "提示："
    echo "  - 连接 Android 设备并启用 USB 调试"
    echo "  - 或启动 Android 模拟器"
fi

# 8. 创建模拟器（可选）
echo ""
read -p "是否创建 Android 模拟器？(y/N): " create_avd
if [[ "$create_avd" =~ ^[Yy]$ ]]; then
    echo ""
    echo "可用的系统镜像："
    "$ANDROID_SDK_DIR/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$ANDROID_SDK_DIR" --list | grep "system-images" | head -5
    
    echo ""
    read -p "输入 AVD 名称（默认: Pixel_5_API_34）: " avd_name
    avd_name=${avd_name:-Pixel_5_API_34}
    
    read -p "输入系统镜像 ID（例如: system-images;android-34;google_apis;x86_64）: " system_image
    
    "$ANDROID_SDK_DIR/cmdline-tools/latest/bin/avdmanager" create avd \
        -n "$avd_name" \
        -k "$system_image" \
        -d "pixel_5" || {
        echo -e "${YELLOW}⚠️  创建失败，可能需要先安装系统镜像${NC}"
        echo "运行: $ANDROID_SDK_DIR/cmdline-tools/latest/bin/sdkmanager \"$system_image\""
    }
fi

echo ""
echo "=== 配置完成 ==="
echo ""
echo -e "${GREEN}✅ Android SDK 已配置完成！${NC}"
echo ""
echo "下一步："
echo "1. 重新加载配置: source ~/.bashrc"
echo "2. 或重新打开终端"
echo "3. 启动 Expo: cd frontend/mobile && npm start"
echo "4. 按 'a' 键打开 Android 模拟器或连接设备"
echo ""
echo "常用命令："
echo "  adb devices          # 查看连接的设备"
echo "  emulator -list-avds # 列出所有模拟器"
echo "  emulator -avd <name> # 启动模拟器"

